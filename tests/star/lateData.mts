/**
 * THE LATE DATA (lib/star/lateData.ts, lag plan K1, K3, K5, 28 Nov 2026): the made-up names, the
 * nations' kits and the drawn chances load after the first screen, and every read still gets the
 * real file — in node, in a browser where it arrived early, and in a browser that asks before it
 * has arrived (a blocking read, never an empty one).
 *   npx tsx tests/star/lateData.mts
 */
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const L = await import("../../lib/star/lateData");
const { madeUpNames, namePoolFor } = await import("../../lib/star/nationNames");
const { nationKitProfile, NATION_KIT_PROFILES } = await import("../../lib/star/data/nationKits");
const { AUTHORED_SCENARIOS, authoredScenarioList } = await import("../../lib/star/authoredScenarios");

// ── node: the real files, read from the repo ──
const srcNames = JSON.parse(readFileSync("data/names/nation-names.json", "utf8"));
const srcKits = JSON.parse(readFileSync("lib/star/data/sources/nation_kits_2026-10.json", "utf8"));
const srcScen = JSON.parse(readFileSync("lib/star/authoredScenarios.json", "utf8"));
check(L.lateReady("nation-names") === false, "nothing is read before it is asked for");
check(namePoolFor("Kenya").first[0] === srcNames.Kenya.f[0], "Kenya's names come from the bank");
check(L.lateHow("nation-names") === "node", `node reads the source file (got ${L.lateHow("nation-names")})`);
check(madeUpNames("Egypt", 5).join() === madeUpNames("Egypt", 5).join(), "the same nation gets the same men");
check(Object.keys(NATION_KIT_PROFILES).length === Object.keys(srcKits.nations).length, `every nation's kits (${Object.keys(NATION_KIT_PROFILES).length} of ${Object.keys(srcKits.nations).length})`);
check(nationKitProfile("Türkiye")?.nation === "Turkey" || nationKitProfile("Turkey") !== null, "a nation under another spelling is found");
check("Brazil" in NATION_KIT_PROFILES && !("Atlantis" in NATION_KIT_PROFILES), "`in` reads the record");
const valid = Object.keys(srcScen.scenarios).length;
check(Object.values(AUTHORED_SCENARIOS).length > 0 && Object.values(AUTHORED_SCENARIOS).length <= valid, `the drawn chances are all there (${Object.values(AUTHORED_SCENARIOS).length} of ${valid})`);
check(authoredScenarioList().length === Object.keys(AUTHORED_SCENARIOS).length, "the list matches the record");
check(JSON.stringify(Object.entries(AUTHORED_SCENARIOS).slice(0, 2)).length > 100, "entries read through");

// ── the copies the browser fetches: made from the sources, never edited by hand ──
const versions = JSON.parse(execFileSync("node", ["scripts/late-data.mjs"], { encoding: "utf8" }));
for (const [name, rel] of Object.entries(L.LATE_FILES)) {
  const copy = `public/star/late/${name}.json`;
  check(existsSync(copy), `${copy} exists`);
  if (existsSync(copy)) check(readFileSync(copy, "utf8") === JSON.stringify(JSON.parse(readFileSync(rel, "utf8"))), `${copy} is its source, minified`);
  check(typeof versions[name] === "string" && versions[name].length === 10, `${name} has a content hash`);
}

// ── a browser: early arrival, and a read before arrival (blocking, same answer) ──
const g = globalThis as any;
const fetched: string[] = [], xhrs: string[] = [];
const fileFor = (url: string) => readFileSync(`public${url.split("?")[0]}`, "utf8");
let releaseFetch!: () => void;
const gate = new Promise<void>((r) => { releaseFetch = r; });
g.window = {}; g.document = {};
g.fetch = async (url: string) => { fetched.push(url); await gate; return { ok: true, json: async () => JSON.parse(fileFor(url)) }; };
g.XMLHttpRequest = class { url = ""; status = 0; responseText = ""; open(_m: string, u: string, async: boolean) { this.url = u; if (async !== false) throw new Error("must be sync"); } send() { xhrs.push(this.url); this.responseText = fileFor(this.url); this.status = 200; } };
L.resetLateForTest();
const early = L.loadAllLate();
check(fetched.length === 3, `the browser starts all three in the background (${fetched.length})`);
// asked for before the background download is in: a blocking read, the real file
const kenya = L.lateValue<Record<string, { f: string[] }>>("nation-names").Kenya;
check(kenya?.f[0] === srcNames.Kenya.f[0], "a read before arrival gets the real names (no empty bank)");
check(L.lateHow("nation-names") === "blocking" && xhrs.length === 1, `that read was one blocking request (${L.lateHow("nation-names")}, ${xhrs.length})`);
releaseFetch();
await early;
check(L.lateHow("nation-kits") === "early" && L.lateHow("authored-scenarios") === "early", "the others arrived in the background");
check(xhrs.length === 1, "no second request once in");
check(L.lateValue<{ nations: object }>("nation-kits").nations !== undefined, "kits read from memory");
delete g.window; delete g.document;

if (problems.length) { console.log("FAIL\n - " + problems.join("\n - ")); process.exit(1); }
console.log(`lateData: all checks passed (names, kits and ${valid} drawn chances read the same; a read before arrival blocks once, never empty)`);

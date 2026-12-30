/** "Report a problem" (X37): the report fits the table that takes it, his words come first, and it says enough to find the save. */
import { makeInitialCareer } from "../../lib/star/careerFlow";
import { lastBroke, lastScreens, noteBroke, noteScreen, phoneName, problemMessage, saveFacts, PROBLEM_MAX } from "../../lib/star/problemReport";
import { PREMIER_LEAGUE_CLUBS } from "../../lib/star/clubs";
import { readFileSync } from "node:fs";
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) { bad++; console.log("FAIL", what); } };

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36";
check(phoneName(IPHONE, 390, 844) === "iPhone iOS 18 Safari 390x844", phoneName(IPHONE, 390, 844));
check(phoneName(ANDROID) === "Android 14 SM-A155F Chrome", phoneName(ANDROID));
check(phoneName("") === "unknown", "no name for itself: unknown");

const player = { firstName: "Theo", lastName: "Brennan", position: "ST", club: "Newcastle", age: 17, nationality: "England", skills: {} } as never;
let c = null as never;
try { c = makeInitialCareer(player, [...PREMIER_LEAGUE_CLUBS]) as never; } catch (e) { console.log("no career", e); bad++; }
const facts = saveFacts(c, 2);
check(/^save 2 v2 S1 W\d+ premier Newcastle age 17 played 0\/\d+ £\d+$/.test(facts), facts);

for (let i = 0; i < 6; i++) noteScreen(`screen${i}`);
noteScreen("screen5");
check(lastScreens().join() === "screen2,screen3,screen4,screen5", `the last four screens, each once (${lastScreens()})`);
noteBroke("Cannot read\n  properties of undefined");
check(lastBroke() === "Cannot read properties of undefined", "one line");

const m = problemMessage("  My cup final is missing 😢 ", { career: c, slot: 2, screens: lastScreens(), broke: lastBroke(), phone: phoneName(IPHONE, 390, 844) });
check(m.split("\n")[0] === "My cup final is missing 😢", "his words are the title in the bugs channel");
check(/save 2/.test(m) && /screen5/.test(m) && /iPhone/.test(m), `the save, the screens and the phone go with them (${m})`);
const long = problemMessage("😢x".repeat(400), { career: c, slot: 3, screens: lastScreens(), broke: "y".repeat(400), phone: phoneName(ANDROID, 390, 844) });
check(long.length <= PROBLEM_MAX && /save 3/.test(long), `never over ${PROBLEM_MAX} letters (${long.length}), and the save is still named`);
check(!/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/.test(long), "never half an emoji");
check(/no career open/.test(problemMessage("x", { career: null, slot: 1, phone: "" })), "no career: it says so");

// It uses the one way in: nothing here writes to the database itself, and the crash page has the button.
const src = (f: string) => readFileSync(new URL(`../../${f}`, import.meta.url), "utf8");
check(/sendReport\(/.test(src("components/star/ReportProblem.tsx")) && !/supabase|fetch\(/.test(src("components/star/ReportProblem.tsx") + src("lib/star/problemReport.ts")), "it sends through tellUs only");
check(/CrashReport/.test(src("app/error.tsx")), "the crash page offers it");
console.log(bad ? `${bad} FAILED` : "problemReport ok");
process.exit(bad ? 1 : 0);

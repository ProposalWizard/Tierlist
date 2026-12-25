/** "Match not finished" (card D10): a refresh mid-match is explained once, with the minute, and never after full time or for another match. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
import type { Fixture } from "../../lib/star/types";
/** A fresh page: the module's memory is gone, the phone's storage is not. */
const page = async (n: number) => (await import(`../../lib/star/matchMark?p=${n}`)) as typeof import("../../lib/star/matchMark");
const f: Fixture = { week: 3, opponent: "Manchester City", home: true, played: false };
const c = { season: 2 };

const a = await page(1);
a.markMatchStarted("me", c, f, "Arsenal");
a.markMatchMinute(12); a.markMatchMinute(53.9); a.markMatchMinute(20);
check(a.leftMatchOf("me", c, f) === null, "nothing said while it is being played");

const b = await page(2);
const m = b.leftMatchOf("me", c, f);
check(m?.minute === 53 && m.us === "Arsenal" && m.opponent === "Manchester City", `after a refresh: the match and the minute (${m?.minute})`);
check(b.leftMatchOf("me#slot2", c, f) === null, "another save is told nothing");
check(b.leftMatchOf("me", c, { ...f, week: 4 }) === null && store.size === 0, "played since, or another match: out of date, thrown away");

b.markMatchStarted("me", c, f, "Arsenal"); b.markMatchMinute(90); b.markMatchOver();
check(store.size === 0, "full time takes the note away");
b.markMatchMinute(40);
check(store.size === 0, "a drill's or a trial's clock leaves no note");

store.set("star-match-left-v1::me", "{broken");
check((await page(3)).leftMatchOf("me", c, f) === null, "a damaged note is nothing, not a crash");
check(b.leftWords(0) === "You left at kick-off." && b.leftWords(1).includes("1st") && b.leftWords(12).includes("12th") && b.leftWords(53).includes("53rd") && b.leftWords(94).includes("after the 90th"), "the words");

let heard = 0; const off = b.onMatchRunningChange(() => heard++);
b.setMatchRunning(true); b.setMatchRunning(true); b.setMatchRunning(false); off(); b.setMatchRunning(true);
check(heard === 2, "the save bars hear a match start and stop once each");

if (problems.length) { console.error("FAIL"); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log("PASS — a match cut off by a refresh is explained once, with its minute, and never otherwise");

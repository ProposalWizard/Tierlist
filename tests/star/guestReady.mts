/**
 * GUEST PLAY, READY TO SWITCH ON (card C2).
 * 1. The switch-on list and its one line, for the states it can be in.
 * 2. The database step shuts guests out of EVERY table a player could write to:
 *    a table made after it was written and missing from its list fails here.
 * 3. A guest's careers follow him into an older account, and the note that says so
 *    never hangs about for the next person on that browser.
 */
import { readFileSync, readdirSync } from "node:fs";
import { guestNow, guestSteps, type GuestFacts } from "../../lib/guest/ready";
import { LAUNCH_MODES } from "../../lib/beta/launchMode";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

const off: GuestFacts = { switchOn: false, siteKey: false, anonymousOn: false, sqlRun: false, mode: "closed_beta" };
const all: GuestFacts = { switchOn: true, siteKey: true, anonymousOn: true, sqlRun: true, mode: "open_beta" };
const state = (f: GuestFacts, id: string) => guestSteps(f).find((s) => s.id === id)?.state;
check(/^Off/.test(guestNow(off)), "off says off");
check(/^On/.test(guestNow(all)), "all done says on");
for (const mode of LAUNCH_MODES) {
  const shut = mode === "coming_soon" || mode === "closed_beta";
  check(/waiting/.test(guestNow({ ...all, mode })) === shut, `${mode}: ${shut ? "waits for" : "open in"} the open beta`);
}
check(/refuses/.test(guestNow({ ...all, anonymousOn: false })), "Supabase says no: says so");
check(guestSteps(off).filter((s) => s.state === "todo").map((s) => s.id).join() === "sql,key,anonymous,switch,beta", "what is left to do today");
check(!guestSteps(all).some((s) => s.state === "todo"), "nothing left when all is done");
check(state({ ...off, sqlRun: null }, "sql") === "unknown", "couldn't ask is not 'to do'");
{ // the site key goes in before Supabase starts asking for it, or email sign-in breaks
  const ids = guestSteps(off).map((s) => s.id);
  check(ids.indexOf("key") < ids.indexOf("secret") && ids.indexOf("sql") < ids.indexOf("switch"), "the order");
}

const DIR = "supabase/migrations/";
const code = (f: string) => readFileSync(DIR + f, "utf8").split("\n").map((l) => l.split("--")[0]).join("\n");
const sql = readFileSync(DIR + "guest_accounts.sql", "utf8");
const list = new Set(Array.from(sql.slice(sql.indexOf("ARRAY["), sql.indexOf("];")).matchAll(/'(\w+)'/g), (m) => m[1]));
/** Open to a guest on purpose: his own career, and what a signed-out visitor can do anyway. */
const OPEN = new Set(["star_careers", "star_hall_of_fame", "star_legend_shares", "vote_tierlist_votes", "feedback", "beta_signups", "star_perf_samples"]);
const writable = new Set<string>();
for (const f of readdirSync(DIR).filter((x) => x.endsWith(".sql") && x !== "guest_accounts.sql")) {
  for (const m of Array.from(code(f).matchAll(/CREATE POLICY\s+(?:"[^"]+"|\w+)\s+ON\s+(?:public\.)?"?(\w+)"?([\s\S]*?);/gi))) {
    if (m[1] !== "storage" && !/\bFOR\s+SELECT\b/i.test(m[2])) writable.add(m[1]);
  }
}
check(writable.size > 40, `found the tables with write rules (${writable.size})`);
for (const t of Array.from(writable)) check(list.has(t) || OPEN.has(t), `guest_accounts.sql: "${t}" can be written by a signed-in player and is not shut to guests (add it to the list, or to OPEN here if a guest should write it)`);
for (const t of Array.from(OPEN)) check(!list.has(t), `"${t}" stays open to a guest`);

const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => Array.from(store.keys())[i] ?? null, get length() { return store.size; },
};
const { makeInitialCareer, makeIdentity } = await import("../../lib/star/careerFlow");
const { saveCareer, slotScope, listSaveSlots } = await import("../../lib/star/storage");
const { rememberGuestForMove } = await import("../../lib/guest/moveSaves");
const { bringGuestCareersIn } = await import("../../lib/guest/bringIn"); // every case of it: tests/star/guestBringIn.mts
const moveGuestSavesInto = (who: string) => bringGuestCareersIn(who, async () => ({ check: "ok", slots: [] }));
void makeIdentity;
const career = (firstName: string) => makeInitialCareer({ firstName, lastName: "Test", age: 18, position: "ST", club: "Arsenal", nationality: "England" } as never, ["Arsenal", "Chelsea", "Liverpool", "Man City"]);
const names = (who: string) => listSaveSlots(who).map((s) => (s.empty ? "-" : s.playerName?.split(" ")[0])).join();
saveCareer(career("Guesty"), slotScope("guest-1", 1));
saveCareer(career("Older"), slotScope("real-1", 1));
rememberGuestForMove("guest-1");
check((await moveGuestSavesInto("real-1")).moved.join() === "2" && names("real-1") === "Older,Guesty,-", `the guest's career goes in a free slot (${names("real-1")})`);
check((await moveGuestSavesInto("real-1")).moved.length === 0, "once only");
rememberGuestForMove("guest-1");
check((await moveGuestSavesInto("guest-1")).moved.length === 0 && (await moveGuestSavesInto("real-2")).moved.length === 0 && names("real-2") === "-,-,-", "a guest who became a real account: the next person here gets nothing of his");

if (problems.length) { console.error("FAIL"); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log("PASS — guest play is ready to switch on, and stays shut out of everything but his own career");

/** The two lines at the top of Saves (card D2): when this device saved, when the online copy did, and when online is behind. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const store = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); },
};
let answer: "ok" | "offline" = "ok"; let cloud: unknown = null;
(globalThis as { fetch?: unknown }).fetch = async (_u: string, o?: { method?: string }) => {
  if (answer === "offline") throw new Error("offline");
  return { ok: true, status: 200, json: async () => (o?.method === "POST" ? { ok: true } : cloud) };
};
const S = await import("../../lib/star/storage");
const { makeInitialCareer } = await import("../../lib/star/careerFlow");
const { PREMIER_LEAGUE_CLUBS } = await import("../../lib/star/clubs");
const { toSavedForm } = await import("../../lib/star/squadSaveCodec");
const c = makeInitialCareer({ firstName: "A", lastName: "B", age: 18, position: "ST", club: "Arsenal", nationality: "England", startYear: 2026, skinTone: "light", clubBadge: null } as never, [...PREMIER_LEAGUE_CLUBS]);

S.saveCareer(c, "acc");
let t = S.saveTimes("acc", 1, c);
check(t.device !== null && Date.now() - t.device < 2000, "this device: saved just now");
check(t.online?.state === "sending" && t.online.at === null, "a new career: on its way up, never saved online yet");
await S.saveCareerToCloud(c, 1, { scope: "acc" });
t = S.saveTimes("acc", 1, c);
check(t.online?.state === "safe" && Date.now() - t.online.at! < 2000, "the upload was accepted: online, just now");

const later = { ...c, week: c.week + 1 };
const now = Date.now();
check(S.saveTimes("acc", 1, later, now).online?.state === "sending", "a change just now is not 'behind': it goes up within a minute");
check(S.saveTimes("acc", 1, later, now + S.BEHIND_AFTER_MS + 1000).online?.state === "behind", "still not up after that: behind");
check(S.saveTimes("acc", 1, c).online?.state === "safe", "all up: safe again");
answer = "offline";
await S.saveCareerToCloud(later, 1, { scope: "acc", leavingPage: true });
t = S.saveTimes("acc", 1, later);
check(t.online?.state === "behind" && !!t.online.at, "an upload failed: behind at once, with when it was last saved");

check(S.saveTimes(S.ANON_SCOPE, 1, c).online === null, "signed out: no online line");
check(S.saveTimes("acc", 9, c).online === null, "the test career: no online line");
answer = "ok"; cloud = { career: toSavedForm(c), updatedAt: "2026-12-20T10:00:00Z" };
await S.reconcileCareerLoad("acc-b", 1);
check(S.saveTimes("acc-b", 1, S.loadCareer("acc-b")!).online?.at === Date.parse("2026-12-20T10:00:00Z"), "opened from online on another device: the time is the online copy's own");
S.clearCareer("acc-b");
check(!Array.from(store.keys()).some((k) => k.includes("online-at") && k.endsWith("::acc-b")), "deleting a save takes its time with it");

if (problems.length) { console.error("FAIL"); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log("PASS — the Saves lines say when each copy was saved, and amber only when online is really behind");

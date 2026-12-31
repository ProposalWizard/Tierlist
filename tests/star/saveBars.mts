/** The save bars' words (card D5): short, and the strong red one whenever there is no safe copy. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const store = new Map<string, string>();
let full = false;
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { if (full && k.startsWith("star-career-v2")) { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; } store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
let up = true;
(globalThis as { fetch?: unknown }).fetch = async () => { if (!up) throw new Error("offline"); return { ok: true, status: 200, json: async () => ({ ok: true }) }; };
const S = await import("../../lib/star/storage");
const { failureWords, otherDeviceWords, twoVersionsWords } = await import("../../lib/star/saveBarWords");
const { makeInitialCareer } = await import("../../lib/star/careerFlow");
const { PREMIER_LEAGUE_CLUBS } = await import("../../lib/star/clubs");
const c = makeInitialCareer({ firstName: "A", lastName: "B", age: 18, position: "ST", club: "Arsenal", nationality: "England", startYear: 2026, skinTone: "light", clubBadge: null } as never, [...PREMIER_LEAGUE_CLUBS]);
const say = () => { const f = S.getSaveFailure(); return f ? failureWords(f, "phone") : null; };

full = true; S.saveCareer(c, "acc");
check(say()?.tone === "amber" && /online save is safe/i.test(say()!.line), "full phone, online works: amber, online safe");
up = false; await S.saveCareerToCloud(c, 1, { scope: "acc", leavingPage: true });
check(say()?.tone === "red" && !/is safe/i.test(say()!.line), "full phone AND no upload: red, and never says the online save is safe");
S.saveCareer(c, "acc");
check(say()?.tone === "red", "…still red at the next save");
up = true; await S.saveCareerToCloud(c, 1, { scope: "acc" });
check(say()?.tone === "amber", "an upload lands: back to amber");
full = false; S.saveCareer(c, "acc");
check(S.getSaveFailure() === null, "both work: no bar");
up = false; await S.saveCareerToCloud(c, 1, { scope: "acc", leavingPage: true });
check(say()?.title === "Not saved online yet", "only the upload failed: says so, save here safe");
up = true; await S.saveCareerToCloud(c, 1, { scope: "acc" });
full = true; S.saveCareer(c, S.ANON_SCOPE);
check(say()?.tone === "red", "signed out and full: red");
check(otherDeviceWords({ device: "phone", minutesAgo: 2 }).line.startsWith("Saved there 2 minutes ago"), "other device");
check(twoVersionsWords(true).later === "After this match" && twoVersionsWords(false).later === "Later", "a match gets the safe way out");
for (const w of [failureWords({ id: 1, reason: "slot-taken", signedIn: true, message: "Not saved online: this slot holds a different career (X, Season 2) from another device. Open Settings → Account and saves." }, "phone")]) check(w.line.startsWith("This slot holds"), "the slot-taken line keeps its reason");
// ── the server put an edited save back (card D3) ──
const { correctedWords } = await import("../../lib/star/saveBarWords");
const m1 = correctedWords(["money"], 50_000);
check(m1.title === "We put your money back to £50k" && m1.line.endsWith("Nothing else changed."), `money only: ${m1.title} ${m1.line}`);
check(/also put back your boots and things you own/.test(correctedWords(["currentBoot", "ownedItems", "money"], 0).line), "money and what it bought");
check(correctedWords(["skills"], 5).title === "We put your skills back", "one part, no money");
check(!/undefined|careerStats|Guard/.test(JSON.stringify(correctedWords(["careerStats", "fame", "trophies", "zzz"], 5))), "no code words, whatever comes back");
{
  const handlers: ((e: unknown) => void)[] = [];
  (globalThis as { window?: unknown }).window = { addEventListener: (_: string, h: (e: unknown) => void) => handlers.push(h), removeEventListener: () => {}, dispatchEvent: (e: unknown) => handlers.forEach((h) => h(e)) };
  let got: { money: number; corrected: string[] } | null = null;
  S.onSaveCorrected((_slot, career, corrected) => { got = { money: career.money, corrected }; });
  const { toSavedForm } = await import("../../lib/star/squadSaveCodec");
  const f = globalThis.fetch;
  (globalThis as { fetch?: unknown }).fetch = async () => ({ ok: true, status: 200, json: async () => ({ ok: true, corrected: ["money"], career: toSavedForm({ ...c, money: 50_000 }) }) });
  full = false;
  await S.saveCareerToCloud({ ...c, money: 999_000_000 }, 1, { scope: "acc3" });
  globalThis.fetch = f;
  check(got !== null && (got as { money: number }).money === 50_000 && (got as { corrected: string[] }).corrected[0] === "money", "an edited save: the game hears what was put back, and to what");
}
if (problems.length) { console.error("FAIL"); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log("PASS — one look, plain words, and red whenever nothing is safe");

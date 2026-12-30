/**
 * MY CAREERS (card D1): the three places, the one small line, earlier saves, the messages, and that no save is lost by
 * the new page: every step is run against the game's real save storage.
 * Run: npx tsx tests/star/myCareers.mts
 */
import fs from "node:fs";
import type { CareerState } from "../../lib/star/types";
import type { OnlineSlot } from "../../lib/star/onlineSlots";

let bad = 0;
const check = (ok: boolean, what: string) => { console.log(`  ${ok ? "ok " : "BAD"} ${what}`); if (!ok) bad++; };

const store = new Map<string, string>();
let full = false;
const ls = {
  getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => { store.delete(k); }, key: (i: number) => [...store.keys()][i] ?? null,
  setItem: (k: string, v: string) => { if (full) throw new DOMException("full", "QuotaExceededError"); store.set(k, String(v)); }, get length() { return store.size; },
};
let net: (u: string, init?: { method?: string }) => Response | null = () => null;
const sent: string[] = [];
Object.assign(globalThis, { localStorage: ls, fetch: async (u: string, init?: { method?: string }) => { sent.push(`${init?.method ?? "GET"} ${u}`); const r = net(u, init); if (!r) throw new Error("offline"); return r; } });

const S = await import("../../lib/star/storage");
const C = await import("../../lib/star/myCareers/cards");
const M = await import("../../lib/star/myCareers/messages");
const { realWays, problemReport } = await import("../../lib/star/myCareers/ways");
const { youLook } = await import("../../lib/star/youPicture/look");
const { sampleMenuCareer } = await import("../../lib/star/menu/sampleCareers");
const { sampleCareers, SAMPLE_SETS } = await import("../../lib/star/myCareers/sample");
const legend = sampleMenuCareer("legend")!, champ = sampleMenuCareer("championship")!, non = sampleMenuCareer("nonleague")!;
const A = S.ANON_SCOPE, USER = "11111111-2222-4333-8444-555555555555";
const put = (scope: string, slot: number, c: CareerState) => S.saveCareer(c, S.slotScope(scope, slot));
const names = (scope: string) => S.listSaveSlots(scope).map((x) => (x.wontOpen ? "?" : x.empty ? "-" : x.playerName)).join("|");

console.log("the three places");
{
  const saves = [{ ...S.summariseSave(1, legend) }, { slot: 2, empty: true }, { slot: 3, empty: true, wontOpen: true, playerName: "Kai Mendes" }];
  const at = (check_: "checking" | "failed" | "ok" | "device-only", online: OnlineSlot[] | null = null, careers: Record<number, CareerState | null> = { 1: legend }) => C.places({ saves, activeSlot: 1, careers, online, check: check_ });
  check(at("checking")[1].kind === "asking" && at("failed")[1].kind === "no-signal", "a place is never called new while the account has not answered");
  check(at("ok", [])[1].kind === "new" && at("device-only")[1].kind === "new", "and is new once it has, or with no account");
  check(["checking", "failed", "ok", "device-only"].every((c) => at(c as "ok", [])[2].kind === "wont-open"), "a career that will not open is never called new");
  const away = at("ok", [{ slot: 2, live: true, updatedAt: 1, playerName: "Theo Brennan", club: "Newcastle United", signed: true, season: 4 }])[1];
  check(away.kind === "career" && away.away && away.name === "Theo Brennan", "a career only the account has is a career, not an empty place");
  check(at("ok", [{ slot: 2, live: false, wontOpen: true, updatedAt: 1, playerName: "Old Timer" }])[1].kind === "wont-open", "one the account has that will not open is said, too");
  const one = at("ok", [{ slot: 1, live: true, updatedAt: 1, playerName: "Someone Else" }])[0];
  check(!!one.other, "a different career in the same place is noticed");
  check(one.playing && one.trophies.length > 0 && !!one.club && one.age !== null && one.stars !== null, "a card has club, age, stars and trophies");
}

console.log("the one small line");
{
  const p = { playing: true, away: false, other: null }, idle = { ...p, playing: false };
  const line = (q: Partial<Parameters<typeof C.stateLine>[1]>, at = p) => C.stateLine(at, { signedIn: true, canSignIn: true, device: "phone", times: { device: 1, online: { state: "safe", at: 1 } }, ...q });
  const says = (l: ReturnType<typeof C.stateLine>) => `${l.words}/${l.fix ?? ""}`;
  check(says(line({})) === "Saved/", "the account has it: Saved");
  check(says(line({ times: { device: 1, online: { state: "sending", at: 1 } } })) === "Saving/", "on its way: Saving");
  check(says(line({ times: { device: 1, online: { state: "sending", at: 1 } } }, idle)) === "Only on this phone/again", "a career nobody is playing does not say Saving for ever");
  check(says(line({ times: { device: 1, online: { state: "behind", at: 1 } } })) === "Only on this phone/again", "behind: Try again");
  check(says(line({ times: { device: 1, online: { state: "behind", at: 1 } }, trying: true })) === "Saving/", "trying again: Saving");
  check(says(line({ signedIn: false, times: { device: 1, online: null } })) === "Only on this phone/sign-in", "not signed in: Sign in");
  check(says(line({ mustChoose: true, times: { device: 1, online: { state: "behind", at: 1 } } })) === "Only on this phone/choose", "two copies want the place: Choose, never a Try again that cannot work");
  check(says(line({ times: { device: null, online: { state: "behind", at: 1 } } })) === "Not saved/again", "nothing has it: never called saved");
  check(says(line({ device: "computer", signedIn: false, times: { device: 1, online: null }, canSignIn: false })) === "Only on this computer/", "on a computer it says computer");
}

console.log("the words");
{
  const all = [M.twoVersions("Theo Brennan", true, false), M.twoVersions("Theo Brennan", false, true), M.mustChoose(true), M.mustChoose(false), M.wontOpen("Theo Brennan"), M.wontOpen(""),
    ...(["quota", "other", "cloud", "slot-taken"] as const).flatMap((reason) => [true, false].map((signedIn) => M.notSaving({ id: 1, reason, signedIn, message: "" }, "phone", "Theo Brennan"))),
    M.putBack(["money"], 50_000), M.matchLeft(63, "Man City"), M.otherDevice({ device: "computer" }), M.askDelete("Theo Brennan"), M.askReplace("Theo Brennan"), M.askGoBack("Sat 8 Aug, before Man City")];
  const text = all.map((m) => [m.title, m.safe, m.main, m.quiet ?? ""].join(" ")).concat(M.NOT_CHANGED, Object.values(C.FIX_WORDS));
  const plumbing = /\bonline\b|\bcop(y|ies)\b|\bsync|\bcheck|\bbackup|\bcloud\b|\bslot|\bserver|—/i;
  check(text.every((t) => !plumbing.test(t)), `no message says online, copy, sync, checked or backup (${text.find((t) => plumbing.test(t)) ?? "none"})`);
  check(all.every((m) => m.title && m.safe && m.main && m.title.length <= 44 && m.safe.length <= 90 && !/[.]$/.test(m.title)), "each is what happened, what is safe, one button");
  check(all.filter((m) => m.id !== "put-back").every((m) => /safe|lost|saved|kept|bring this career back|before you play|would be lost/i.test(m.safe)), "and each says what is safe");
  const screens = ["MyCareers", "parts", "looks", "SaveMessage", "SaveMessages"].map((f) => fs.readFileSync(`components/star/careers/${f}.tsx`, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ""));
  const seen = screens.flatMap((s) => [...s.matchAll(/>([^<>{}=;()]*[a-z]{3}[^<>{}=;()]*)</g)].map((m) => m[1].trim()));
  check(seen.length > 8 && seen.every((t) => !plumbing.test(t)), `nor does the page (${seen.length} pieces of text)`);
  check(problemReport("x".repeat(900), "Theo Brennan", "Newcastle", 1).length <= 500, "a problem fits the table that takes it");
}

console.log("deleting, and bringing back");
{
  put(A, 1, legend); put(A, 2, champ); put(A, 3, non);
  const w = realWays(A);
  const id = w.keepFirst(2, w.peek(2)!);
  check(!!id, "a delete keeps the career first");
  // what the game's own delete then does (app/star-dev/page.tsx handleDeleteSave)
  S.backupCareer(A, 2, champ, S.WHY_DELETED); S.clearCareer(S.slotScope(A, 2));
  check(names(A) === "Leon Hartley|-|Danny Ashworth", `only that one goes (${names(A)})`);
  const rows = w.rows(2, null, null), last = C.bringBack(rows, Date.now());
  check(rows.length === 1 && last?.id === id, "kept once, not twice, and the empty place offers it");
  check(C.bringBack(rows, Date.now() + 29 * 86_400_000)?.id === id && C.bringBack(rows, Date.now() + 31 * 86_400_000) === null, "for 30 days");
  const r = await w.restore(id!, null, null);
  check(r.ok && names(A) === "Leon Hartley|Kai Mendes|Danny Ashworth" && w.peek(2)!.week === champ.week, "Undo puts it back as it was");
  full = true;
  check(w.keepFirst(3, { ...non, week: non.week + 1 }) === null && names(A) === "Leon Hartley|Kai Mendes|Danny Ashworth", "a full phone: no copy, and nothing has changed");
  full = false;
}

console.log("going back to an earlier save");
{
  const w = realWays(A), on = { ...legend, week: legend.week + 4 };
  S.backupCareer(A, 1, legend, "kept"); put(A, 1, on);
  const rows = C.earlierRows(w.rows(1, null, on), w.decode, Date.now());
  check(rows.length === 1 && rows[0].readable && !/undefined|NaN/.test(JSON.stringify(rows)), `the list says where each one was: "${rows[0]?.title}", "${rows[0]?.when}"`);
  check(/^\w{3} \d{1,2} \w{3}, before /.test(C.pointWords(non)), `"${C.pointWords(non)}"`);
  const r = await w.restore(rows[0].id, null, on);
  check(r.ok && w.peek(1)!.week === legend.week && !!r.kept, "it goes back, and where you were is kept");
  const undo = r.ok && r.kept ? await w.restore(r.kept.id, null, w.peek(1)) : null;
  check(!!undo?.ok && w.peek(1)!.week === on.week, "Undo returns to where you were");
  full = true;
  const no = await w.restore(rows[0].id, null, { ...on, week: on.week + 1 });
  full = false;
  check(!no.ok && w.peek(1)!.week === on.week, "no room to keep where you are: nothing changes");
}

console.log("the account's own earlier saves (star_career_history.sql run, or not yet)");
{
  const w = realWays(A);
  net = () => new Response(JSON.stringify({ on: false, backups: [] }));
  const off = await w.account();
  check(!off.on && w.rows(1, off, null).length > 0, "not run yet: this phone's own are listed, as before");
  net = () => null;
  check((await w.account().catch(() => null)) !== null && w.rows(1, await w.account(), null).length > 0, "no signal: the same");
  const extra = { on: true, backups: [{ id: "acc-1", slot: 1, at: Date.now() - 1000, why: "deleted", playerName: "Leon Hartley", club: "Arsenal", season: 7, age: 27, device: "computer" }] } as unknown as Parameters<typeof w.rows>[1];
  const both = C.earlierRows(w.rows(1, extra, null), w.decode, Date.now());
  check(both.some((r) => r.id === "acc-1" && r.title === "Season 7"), "run: the account's are in the same list");
}

console.log("two that want one place");
{
  store.clear(); put(USER, 1, legend); put(USER, 2, champ); put(USER, 3, non);
  net = () => null;
  const w = realWays(USER), theirs = { ...legend, week: legend.week + 6 };
  const clash = { slot: 1, local: { career: legend, savedAt: 1 }, cloud: { career: theirs, savedAt: 2, device: "computer" as const }, spareSlot: null, cloudVersion: null, why: "diverged" } as unknown as Parameters<typeof w.keep>[0];
  const kept = w.keep(clash, "cloud", "backup");
  check(kept?.week === theirs.week && S.peekSlotCareer(USER, 1)!.week === theirs.week, "Keep this one: that one is in the place");
  check(S.listCareerBackups(USER).some((b) => S.careerFromBackup(b)?.week === legend.week), "and the other is in earlier saves");
  full = true; const before = names(USER);
  const no = w.keep({ ...clash, local: { career: { ...legend, week: legend.week + 1 }, savedAt: 1 } } as typeof clash, "cloud", "backup");
  full = false;
  check(no === null && names(USER) === before, "no room for the other: nothing is replaced");
  const spare = { ...clash, spareSlot: 3 } as typeof clash;
  S.clearCareer(S.slotScope(USER, 3));
  check(!!w.keep(spare, "local", "spare") && S.peekSlotCareer(USER, 3)?.week === theirs.week, "Keep both: the other goes to the free place");
}

console.log("try again");
{
  sent.length = 0;
  const w = realWays(USER), newer = { ...legend, week: 30 };
  put(USER, 2, { ...champ, week: 20 });
  await w.again(2, null);
  check(S.peekSlotCareer(USER, 2)!.week === 20 && sent.some((x) => x.startsWith("POST") && x.includes("slot=2")), "a career nobody is playing goes up as it is stored, never written over");
  await w.again(1, newer);
  check(S.peekSlotCareer(USER, 1)!.week === 30, "the one being played is written here first");
  store.set("probe", "1"); sent.length = 0;
  const a = realWays(A); put(A, 1, non); await a.again(1, non);
  check(!a.signedIn() && sent.length === 0, "not signed in: nothing is sent");
}

console.log("his picture: who he is in that save");
{
  const L = (c: CareerState) => youLook(c)!.key, k = L(champ), club = champ.player.club;
  check(k === L(JSON.parse(JSON.stringify(champ))) && k === L({ ...champ, week: champ.week + 3, money: 1 } as CareerState), "the same man, the same picture: a week or money never draws him again");
  check(k !== L({ ...champ, squadNumber: 77 } as CareerState), "a new number is a new picture");
  const kits = { home: { shirt: "#123456", trim: "#abcdef", shorts: "#123456", socks: "#123456" }, away: { shirt: "#ffffff", trim: "#000000" } };
  const mine = youLook({ ...champ, clubKits: { ...champ.clubKits, [club]: kits } } as unknown as CareerState)!;
  check(mine.key !== k && mine.kit.shirt === "#123456", "the kit of that save is the kit he wears");
  check(k !== L({ ...champ, player: { ...champ.player, skinTone: (champ.player.skinTone ?? 0) === 0 ? 3 : 0 } } as unknown as CareerState), "another look is another picture");
  check(k !== youLook(champ, "leg")!.key && k !== youLook(champ, "new")!.key, "and another ground, for its light");
  check(new Set([legend, champ, non].map(L)).size === 3, "three careers, three pictures");
  check(youLook(null) === null && youLook({} as CareerState) === null, "no career or a broken one: none, the painted player stands in");
  const make = fs.readFileSync("lib/star/youPicture/make.ts", "utf8");
  check(!/setToonYou\(/.test(make) && /dispose/.test(make), "drawing another career never changes the one being played, and lets go of the 3D after");
}

console.log("the wiring");
{
  const page = fs.readFileSync("app/star-dev/page.tsx", "utf8"), bars = fs.readFileSync("components/star/SaveBars.tsx", "utf8"), msgs = fs.readFileSync("components/star/careers/SaveMessages.tsx", "utf8");
  check(/if \(careersOpen && !cloudLoading\)/.test(page) && /onCareers=\{setCareersOpen\}/.test(page) && /onCareers=\{\(\) => setCareersOpen\("play"\)\}/.test(page), "Load, New career when full and Settings open it, never while a career is loading");
  check(/<ClashAtLoad\b/.test(page), "two versions of a career: the same page's card asks");
  check(/onDelete=\{handleDeleteSave\}/.test(page) && /handleReplaceSave\(slot, wanted\)/.test(page), "delete and replace are the game's own, copy first");
  check(/return <SaveMessages \/>/.test(bars) && /if \(inMatch\) return null;/.test(msgs), "every save message is one card, and none shows during a match");
  for (const s of SAMPLE_SETS) { const x = sampleCareers(s.id); check(x.saves().length === 3 && !!x.ways, `test page: ${s.label}`); }
}

console.log("one look, Your ground, on every save screen (Harry, 30 Dec 2026: match Settings)");
{
  const read = (f: string) => fs.readFileSync(f, "utf8"), S = "components/star/";
  const screens = ["careers/MyCareers.tsx", "careers/parts.tsx", "careers/looks.tsx", "careers/SaveMessage.tsx", "careers/SaveMessages.tsx", "MatchNotFinished.tsx", "MoveSavesPanel.tsx", "BackupCard.tsx", "menu/ReplaceSaves.tsx"].map((f) => S + f)
    .concat("components/guest/GuestSavePrompt.tsx", "components/guest/AfterSignIn.tsx", "components/app/AppBackupCard.tsx");
  for (const f of screens) check(!/yc-gold|yc-quiet|yc-head|PressButton|settingsKit|askConfirm|kib-press|mm-continue|mm-sheet|gs-link|(?:bg|text)-(?:gray|emerald|blue|amber)-/.test(read(f)), `${f}: only the shared bar, cards and buttons`);
  const css = read(S + "careers/careers.css"), set = read(S + "settings/settings.css");
  for (const part of [".kst-bar {", ".kst-gold {", ".kst-quiet {", ".kst-shade {"]) check(css.includes(part) && !set.split("\n").some((l) => l.startsWith(part) || l.startsWith(`.kst-root ${part}`)), `${part.slice(0, -2)} is written once, for Settings and the saves`);
  const pics = [...(css + set + read("components/guest/guestSave.css")).matchAll(/url\("?(\/star\/[^)"]+)/g)].map((m) => m[1]);
  check(pics.length > 2 && pics.every((f) => fs.existsSync(`public${f}`)), `every picture these screens use is there (${pics.length})`);
  check(/<GroundBack\b/.test(read(S + "settings/SettingsHome.tsx")) && (read(S + "careers/MyCareers.tsx").match(/<GroundBack\b/g) ?? []).length === 2 && /<GroundBack\b/.test(read(S + "careers/parts.tsx")), "Settings, Load career, which copy and Earlier saves stand on the same ground");
}

if (bad) { console.error(`myCareers: ${bad} bad`); process.exit(1); }
console.log("myCareers: ok");
process.exit(0);

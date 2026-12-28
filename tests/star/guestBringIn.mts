/**
 * A GUEST SIGNS IN AND KEEPS THE CAREER THEY WERE PLAYING, EVERY TIME (card C1; Harry, 28 Dec 2026: "we can give the
 * option without forcing it"). The game's real save storage on a pretend browser and a pretend server; every case an
 * account can be in. After each one: every career that was there before is still somewhere, once.
 * Run: npx tsx tests/star/guestBringIn.mts
 */
import type { CareerState } from "../../lib/star/types";

let bad = 0;
const check = (ok: boolean, what: string) => { console.log(`  ${ok ? "ok " : "BAD"} ${what}`); if (!ok) bad++; };

// ── a browser whose storage can fill up ──
const store = new Map<string, string>();
let room = Infinity;
const used = () => Array.from(store.entries()).reduce((n, [k, v]) => n + k.length + v.length, 0);
const ls = {
  getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => { store.delete(k); }, key: (i: number) => Array.from(store.keys())[i] ?? null,
  setItem: (k: string, v: string) => {
    if (used() - (store.has(k) ? k.length + store.get(k)!.length : 0) + k.length + String(v).length > room) { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; }
    store.set(k, String(v));
  },
  clear: () => store.clear(), get length() { return store.size; },
};
// ── a server: the account's saves online ──
const online = new Map<number, { career: Record<string, unknown>; updatedAt: string }>();
let signal = true, asked = 0;
const wrote: string[] = [];
const fakeFetch = async (url: string, init?: { method?: string; body?: unknown }) => {
  asked++;
  if (!signal) throw new Error("no signal");
  const json = (x: unknown, status = 200) => new Response(JSON.stringify(x), { status });
  const slot = Number(new URL(url, "http://x").searchParams.get("slot") ?? 1);
  if (url.startsWith("/api/star/career/slots")) {
    return json({ mode: "online", slots: Array.from(online.entries()).map(([n, r]) => ({ slot: n, live: true, updatedAt: 1, playerName: nm(r.career as unknown as CareerState), season: r.career.season, week: r.career.week })) });
  }
  if (url.startsWith("/api/star/career")) {
    if (init?.method === "DELETE") { wrote.push(`delete ${slot}`); online.delete(slot); return json({ ok: true }); }
    if (init?.method === "POST") {
      const body = typeof init.body === "string" ? init.body : null;
      wrote.push(`save ${slot}`);
      if (body) online.set(slot, { career: JSON.parse(body), updatedAt: new Date().toISOString() });
      return json({ ok: true });
    }
    return json(online.get(slot) ?? null);
  }
  return json({}, 404);
};
Object.assign(globalThis, { localStorage: ls, fetch: fakeFetch });
delete process.env.NEXT_PUBLIC_PLAY_FIRST; delete process.env.NEXT_PUBLIC_GUEST_ACCOUNTS; delete process.env.NEXT_PUBLIC_KIB_APP;

const S = await import("../../lib/star/storage");
const { makeInitialCareer, makeIdentity } = await import("../../lib/star/careerFlow");
const B = await import("../../lib/guest/bringIn");
const D = await import("../../lib/guest/deviceGuest");
const X = await import("../../lib/guest/xpBank");
const M = await import("../../lib/guest/moveSaves");
const H = await import("../../lib/star/hallOfFame");

function nm(c: CareerState | null): string { return c ? `${c.player.firstName} ${c.player.lastName}` : "-"; }
const CLUBS = ["Arsenal", "Chelsea", "Liverpool", "Man City"];
const career = (first: string, more: Partial<CareerState> = {}): CareerState =>
  ({ ...makeInitialCareer({ firstName: first, lastName: "Test", age: 18, position: "ST", club: "Arsenal", nationality: "England" } as never, CLUBS), ...more });
const ME = "11111111-1111-4111-8111-111111111111";
const here = (who: string) => [1, 2, 3].map((s) => nm(S.peekSlotCareer(who, s)).split(" ")[0]).join();
const onlineNow = (slot: number, c: CareerState) => {
  const key = `star-career-v2::seed`; S.saveCareer(c, "seed"); const form = JSON.parse(store.get(key)!); S.clearCareer("seed"); store.delete(key);
  online.set(slot, { career: form, updatedAt: new Date().toISOString() });
};
function fresh() { store.clear(); online.clear(); wrote.length = 0; room = Infinity; signal = true; for (const w of [ME, S.ANON_SCOPE, "guest-9"]) for (const s of [1, 2, 3]) S.clearCareer(S.slotScope(w, s)); store.clear(); }
const guest = (slot: number, c: CareerState, playing = false) => { S.saveCareer(c, S.slotScope(S.ANON_SCOPE, slot)); if (playing) S.saveActiveSlot(S.ANON_SCOPE, slot); };
const mine = (slot: number, c: CareerState) => S.saveCareer(c, S.slotScope(ME, slot));

{ console.log("a new account");
  fresh(); guest(1, career("Guesty", { week: 7 }), true);
  S.saveStarPhase("season-awards", S.ANON_SCOPE);
  const r = await B.bringGuestCareersIn(ME);
  check(here(ME) === "Guesty,-,-" && here(S.ANON_SCOPE) === "-,-,-", `moved, not copied (${here(ME)})`);
  check(r.moved.join() === "1" && r.name === "Guesty Test" && r.waiting === 0 && S.loadActiveSlot(ME) === 1, "and it is the one open");
  check(S.peekSlotCareer(ME, 1)!.week === 7 && S.loadStarPhase(ME)?.phase === "season-awards", "at the same week, on the same screen");
  check(r.cans === 2 && S.peekSlotCareer(ME, 1)!.kibCans.basic === career("Guesty").kibCans.basic + 2, "with two energy cans");
  check(!D.deviceGuestHere(), "and nobody is a guest here any more");
  const again = await B.bringGuestCareersIn(ME);
  check(again.moved.length === 0 && here(ME) === "Guesty,-,-", "opening the game again brings nothing twice");
}
{ console.log("the account has saves on this device");
  fresh(); mine(1, career("Older")); S.saveActiveSlot(ME, 1); guest(1, career("Guesty"), true);
  const r = await B.bringGuestCareersIn(ME);
  check(here(ME) === "Older,Guesty,-" && S.loadActiveSlot(ME) === 2 && r.moved.join() === "2", `next to them, and it is the one open (${here(ME)})`);
}
{ console.log("the account's saves are only online (a new phone)");
  fresh(); onlineNow(1, career("Older")); onlineNow(2, career("Second")); guest(1, career("Guesty"), true);
  const r = await B.bringGuestCareersIn(ME);
  check(here(ME) === "-,-,Guesty" && r.moved.join() === "3", `the slot that is empty online too (${here(ME)})`);
  const load = await S.reconcileCareerLoad(ME, 1);
  check(load.kind === "career" && nm(load.career) === "Older Test", "the older one still opens from the account");
}
{ console.log("three careers played as a guest, the second being played");
  fresh(); guest(1, career("One")); guest(2, career("Two")); guest(3, career("Three")); S.saveActiveSlot(S.ANON_SCOPE, 2);
  const r = await B.bringGuestCareersIn(ME);
  check(here(ME).split(",").sort().join() === "One,Three,Two" && r.moved.length === 3 && nm(S.peekSlotCareer(ME, S.loadActiveSlot(ME))) === "Two Test", `all three, and Two is open (${here(ME)})`);
  await new Promise((d) => setTimeout(d, 50));
  check(wrote.filter((w) => w.startsWith("save")).length === 2, `the two not open are sent online at once (${wrote.join()})`);
  check(r.cans === 2 && [1, 2, 3].filter((s) => S.peekSlotCareer(ME, s)!.signInGift).length === 1, "one gift, in the one being played");
}
{ console.log("one free slot, two guest careers");
  fresh(); mine(1, career("A")); mine(2, career("B")); guest(1, career("Rest")); guest(2, career("Playing"), true);
  const r = await B.bringGuestCareersIn(ME);
  check(here(ME) === "A,B,Playing" && here(S.ANON_SCOPE) === "Rest,-,-" && r.waiting === 1, `the one being played gets it; the other waits (${here(ME)} | ${here(S.ANON_SCOPE)})`);
}
{ console.log("every save full");
  fresh(); mine(1, career("A")); mine(2, career("B")); mine(3, career("C")); guest(1, career("Guesty", { week: 9 }), true);
  const before = new Map(store);
  const r = await B.bringGuestCareersIn(ME);
  check(r.moved.length === 0 && r.waiting === 1 && here(ME) === "A,B,C" && store.get("star-career-v2::anon") === before.get("star-career-v2::anon"), "nothing is touched; it waits");
  S.listSaveSlots(ME); S.loadCareer(ME);
  check(here(S.ANON_SCOPE) === "Guesty,-,-" && D.deviceGuestHere(), "and it can still be played signed out");
  check(B.guestCareersWaiting(ME).first?.playerName === "Guesty Test", "the menu knows whose it is");
  const none = await B.bringInOver(ME, 2, { here: () => false, account: async () => false, online: async () => null, onlineCareer: async () => null });
  check(none === null && here(ME) === "A,B,C" && here(S.ANON_SCOPE) === "Guesty,-,-", "no copy of the old one could be kept: nothing changes");
  const o = await B.bringInOver(ME, 2);
  check(here(ME) === "A,Guesty,C" && o?.moved.join() === "2" && S.loadActiveSlot(ME) === 2 && S.peekSlotCareer(ME, 2)!.week === 9, `it takes the one picked (${here(ME)})`);
  check(S.listCareerBackups(ME).some((b) => b.playerName === "B Test" && S.careerFromBackup(b)), "which is in Backups and opens");
  check(here(S.ANON_SCOPE) === "-,-,-", "and is not left behind twice");
}
{ console.log("every save full, but only online");
  fresh(); onlineNow(1, career("A")); onlineNow(2, career("B")); onlineNow(3, career("C")); guest(1, career("Guesty"), true);
  const r = await B.bringGuestCareersIn(ME);
  S.listSaveSlots(ME);
  check(r.waiting === 1 && here(ME) === "-,-,-" && here(S.ANON_SCOPE) === "Guesty,-,-", "it waits; it does not sit on top of one of them");
  const o = await B.bringInOver(ME, 3);
  await new Promise((d) => setTimeout(d, 50));
  check(!!o && here(ME) === "-,-,Guesty" && S.listCareerBackups(ME).some((b) => b.playerName === "C Test"), "the online one is copied to Backups before it is put away");
  check(wrote.join() === "delete 3,save 3", `online: the old one goes, then ours is sent (${wrote.join()})`);
}
{ console.log("no signal at that moment");
  fresh(); onlineNow(1, career("Older")); guest(1, career("Guesty"), true); signal = false;
  const r = await B.bringGuestCareersIn(ME);
  check(r.moved.join() === "3" && here(ME) === "-,-,Guesty", `they keep playing it, in the slot least likely taken (${here(ME)})`);
  signal = true; fresh(); onlineNow(3, career("Older")); guest(1, career("Guesty"), true); signal = false;
  await B.bringGuestCareersIn(ME); signal = true;
  const load = await S.reconcileCareerLoad(ME, 3);
  check(load.kind === "clash" && nm(load.clash.local.career) === "Guesty Test" && nm(load.clash.cloud.career) === "Older Test", "taken after all: the game asks which to keep, with both there");
}
{ console.log("the phone is nearly full");
  fresh(); mine(1, career("Older")); guest(1, career("Guesty"), true); room = used() + 2000;
  const r = await B.bringGuestCareersIn(ME);
  check(here(ME) === "Older,Guesty,-" && r.moved.join() === "2", `no room for two copies: moved all the same (${here(ME)})`);
  fresh(); mine(1, career("Older")); guest(1, career("Guesty"), true); room = used();
  const raw = store.get("star-career-v2::anon"), full = await B.bringGuestCareersIn(ME);
  room = Infinity;
  check(full.waiting === 1 && store.get("star-career-v2::anon") === raw && here(ME) === "Older,-,-", `not one letter of room: it stays where it was, untouched (${here(ME)} | ${here(S.ANON_SCOPE)})`);
  await B.bringGuestCareersIn(ME); check(here(ME) === "Older,Guesty,-", "room again: it comes in");
}
{ console.log("the page was closed half way");
  fresh(); guest(1, career("Guesty", { week: 4 }), true); store.set(`star-career-v2::${ME}`, store.get("star-career-v2::anon")!);
  const r = await B.bringGuestCareersIn(ME);
  check(here(ME) === "Guesty,-,-" && here(S.ANON_SCOPE) === "-,-,-" && r.moved.join() === "1", "copied but not cleared: one career, not two");
  fresh(); guest(1, career("Guesty"), true);
  const [a, b] = await Promise.all([B.bringGuestCareersIn(ME), B.bringGuestCareersIn(ME)]);
  check(here(ME) === "Guesty,-,-" && a.moved.length + b.moved.length === 1, "two tabs at once: one career, not two");
}
{ console.log("other careers it must handle");
  fresh(); guest(1, makeIdentity({ firstName: "Trial", lastName: "Test", age: 17, position: "ST", club: "", nationality: "England" } as never) as CareerState, true);
  await B.bringGuestCareersIn(ME);
  check(here(ME) === "Trial,-,-", "one still on trial, with no club");
  fresh(); store.set(`star-career-v2::${ME}`, JSON.stringify({ version: 1, player: { firstName: "Old", lastName: "One" } })); guest(1, career("Guesty"), true);
  await B.bringGuestCareersIn(ME);
  check(here(ME) === "-,Guesty,-" && !!S.unopenedSave(ME, 1), "a save here that will not open is not written over");
  fresh(); S.saveCareer(career("Account"), "guest-9"); M.rememberGuestForMove("guest-9"); guest(1, career("Device"), true); mine(1, career("A")); mine(2, career("B"));
  const r = await B.bringGuestCareersIn(ME);
  check(here(ME) === "A,B,Device" && r.waiting === 1 && M.guestIdToMove() === "guest-9", "a guest account's career too: waiting, and not forgotten");
  S.clearCareer(S.slotScope(ME, 1)); await B.bringGuestCareersIn(ME);
  check(here(ME) === "Account,B,Device" && M.guestIdToMove() === null, "a slot frees up: it comes in by itself");
}
{ console.log("what comes along");
  fresh();
  const row = (season: number, yourRank: number) => ({ season, ballonDor: { winner: "x", club: "y", yourRank } });
  const c = career("Guesty", { season: 4, seasonHistory: [row(1, 0), row(2, 3), row(3, 1)] as never });
  guest(1, c, true); X.noteCareerXp(S.ANON_SCOPE, c); X.noteCareerXp(S.ANON_SCOPE, c);
  check(X.xpWaiting(S.ANON_SCOPE) === 15 * 3 + 30 + 60, `XP is written down once a season (${X.xpWaiting(S.ANON_SCOPE)})`);
  const done = career("Legend", { retired: true, season: 9 });
  H.addToHall(S.ANON_SCOPE, done); S.backupCareer(S.ANON_SCOPE, 2, career("Kept"), "deleted");
  X.noteCareerXp(S.ANON_SCOPE, done);
  const total = X.xpWaiting(S.ANON_SCOPE), r = await B.bringGuestCareersIn(ME);
  check(total === 185 && r.xp === total && X.xpWaiting(ME) === total && X.xpWaiting(S.ANON_SCOPE) === 0, `all of it comes, also from a career that is over (${r.xp})`);
  check(H.loadHall(ME).entries.length === 1 && S.listCareerBackups(ME).some((b) => b.playerName === "Kept Test"), "the Hall of Fame and Backups too");
  X.noteCareerXp(ME, S.peekSlotCareer(ME, 1)!);
  check(X.xpWaiting(ME) === total, "the same seasons are not counted again in the account");

  // ── the server's answers: nothing leaves the list before it is settled ──
  const answers: (() => Response)[] = []; const sent: string[] = [];
  const say = (x: unknown, status = 200) => () => new Response(JSON.stringify(x), { status });
  Object.assign(globalThis, { fetch: async (_u: string, i: { body: string }) => { sent.push(JSON.parse(i.body).event_type); const a = answers.shift(); if (!a) throw new Error("no signal"); return a(); } });
  check((await X.sendXpBank(ME)) === 0 && X.xpWaiting(ME) === total, "no signal: all still waiting");
  answers.push(say({}, 500)); check((await X.sendXpBank(ME)) === 0 && X.xpWaiting(ME) === total, "the server is down: all still waiting");
  answers.push(say({}, 401)); await X.sendXpBank(ME); check(X.xpWaiting(ME) === total, "signed out meanwhile: all still waiting");
  answers.push(say({ xp_awarded: 15 }), say({ capped: true }), say({ xp_awarded: 30 }), say({ duplicate: true }), say({ xp_awarded: 50 }));
  const paid = await X.sendXpBank(ME);
  check(paid === 15 + 30 + 50 && X.xpWaiting(ME) === 30, `paid, a full day keeps the rest of that kind for tomorrow (${paid} paid, ${X.xpWaiting(ME)} waiting)`);
  X.noteCareerXp(ME, c); check(X.xpWaiting(ME) === 30, "what was paid is never asked for again");
  Object.assign(globalThis, { fetch: fakeFetch });
}
{ console.log("a guest sends nothing");
  fresh(); guest(1, career("Guesty"), true); asked = 0;
  await S.saveCareerToCloud(career("Guesty"), 1, { scope: S.ANON_SCOPE }); await S.clearCareerFromCloud(1, S.ANON_SCOPE); await S.reconcileCareerLoad(S.ANON_SCOPE, 1);
  check(asked === 0, `no uploads, no deletes, no questions while signed out (${asked})`);
}

if (bad) { console.error(`FAIL — ${bad}`); process.exit(1); }
console.log("PASS — a guest who signs in keeps the career they were playing, whatever the account holds");

/**
 * THE PHONE APP'S OPTIONAL SIGN-IN (card C4), end to end in memory: the app's real
 * request layer (lib/app/offline.ts), the real save code (storage.ts) and the real
 * save rules (saveClash.ts, onlineSlots.ts) against a pretend website and Google.
 *
 * Not covered: the phone itself (the browser sheet and the way back into the app).
 */
import { spawnSync } from "node:child_process";
import type { CareerState } from "../../lib/star/types";

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
const OFF = process.env.KIB_TEST_OFF === "1";
process.env.NEXT_PUBLIC_KIB_APP = "1";
if (OFF) delete process.env.NEXT_PUBLIC_KIB_APP_SIGNIN; else process.env.NEXT_PUBLIC_KIB_APP_SIGNIN = "on";
// After those two: the app's switches are read once, when its files load.
const { mayReplaceCloud, readStamp } = await import("../../lib/star/saveClash");
const { checkSlotUpload, readSlotCheck, SLOT_CHECK_HEADER } = await import("../../lib/star/onlineSlots");
const { readSaveBody } = await import("../../lib/star/saveBodyServer");
const { makeInitialCareer } = await import("../../lib/star/careerFlow");

// ── The phones: each its own storage ──
const phones: Record<string, Map<string, string>> = { one: new Map(), two: new Map() };
let phone = phones.one;
const g = globalThis as unknown as Record<string, unknown>;
g.localStorage = { getItem: (k: string) => phone.get(k) ?? null, setItem: (k: string, v: string) => { phone.set(k, String(v)); }, removeItem: (k: string) => { phone.delete(k); }, clear: () => phone.clear(), key: (i: number) => Array.from(phone.keys())[i] ?? null, get length() { return phone.size; } };
g.window = globalThis; g.location = new URL("https://localhost/");
g.addEventListener = () => {}; g.removeEventListener = () => {}; g.dispatchEvent = () => true;
g.Element = class { setAttribute() {} setAttributeNS() {} }; g.SVGImageElement = class {};
g.HTMLImageElement = class { get src() { return ""; } set src(_v: string) {} };
const net = { up: true };
Object.defineProperty(globalThis, "navigator", { configurable: true, value: { get onLine() { return net.up; }, userAgent: "iPhone", maxTouchPoints: 5 } });

// ── The website: the same checks as app/api/star/career/route.ts ──
type Row = { career: Record<string, unknown>; updated_at: string };
const rows = new Map<string, Row>();
const asked: string[] = [];
let lastKeep = false; // the last request asked to outlive the page
let clock = Date.now();
const website = async (input: unknown, init: RequestInit = {}): Promise<Response> => {
  const url = new URL(String(input), "https://localhost");
  if (url.pathname === "/packed/index.json") return Response.json({ images: {}, routes: {}, supabase: {}, rosters: {} });
  if (!net.up) throw new TypeError("Failed to fetch");
  lastKeep = !!init.keepalive;
  const h = new Headers(init.headers), who = /^Bearer login-(\w+)$/.exec(h.get("authorization") ?? "")?.[1];
  asked.push(`${init.method ?? "GET"} ${url.host}${url.pathname}${who ? ` as ${who}` : ""}`);
  if (url.pathname !== "/api/star/career") return Response.json({ on: false, backups: [] });
  if (!who) return Response.json(null);
  if (url.searchParams.get("stamps")) return Response.json({ slots: Array.from(rows).filter(([k]) => k.startsWith(who + "#")).map(([k, r]) => { const st = readStamp(r.career.sync); return { slot: Number(k.split("#")[1]), updatedAt: r.updated_at, deleted: false, stampId: st?.id ?? null, device: st?.device ?? null }; }) });
  const key = `${who}#${url.searchParams.get("slot") ?? 1}`, row = rows.get(key) ?? null;
  if (init.method === "DELETE") { rows.delete(key); return Response.json({ ok: true }); }
  if (init.method !== "POST") return Response.json(row ? { career: row.career, updatedAt: row.updated_at } : null);
  const career = await readSaveBody(new Request("https://x/", { method: "POST", headers: h, body: init.body })) as Record<string, unknown>;
  if (!mayReplaceCloud(row ? readStamp(row.career.sync) : null, readStamp(career.sync)).ok) return Response.json({ ok: false, stale: true }, { status: 409 });
  const { refusal } = await checkSlotUpload(async () => row, career, readSlotCheck(h.get(SLOT_CHECK_HEADER)));
  if (refusal) return Response.json({ ok: false, ...refusal }, { status: 409 });
  clock += 1000;
  rows.set(key, { career, updated_at: new Date(clock).toISOString() });
  return Response.json({ ok: true });
};
g.fetch = website;

const S = await import("../../lib/star/storage");
const { installOffline } = await import("../../lib/app/offline");
const B = await import("../../lib/app/backup");
const { readAppAccount, appBackupOn, APP_SIGN_IN } = await import("../../lib/app/signInState");
await installOffline();

const CLUBS = ["Arsenal", "Chelsea", "Liverpool", "Man City"];
const made = (firstName: string, money = 0): CareerState => ({ ...makeInitialCareer({ firstName, lastName: "Test", age: 18, position: "ST", club: "Arsenal", nationality: "England" } as never, CLUBS), money } as CareerState);
const A = S.ANON_SCOPE;
const put = (slot: number, c: CareerState) => S.saveCareer(c, S.slotScope(A, slot));
const upload = (slot: number) => S.saveCareerToCloud(S.peekSlotCareer(A, slot)!, slot, { scope: S.slotScope(A, slot) });
const here = () => S.listSaveSlots(A).map((s) => (s.empty ? "-" : s.playerName?.split(" ")[0])).join();
const online = (who: string) => [1, 2, 3].map((n) => { const p = rows.get(`${who}#${n}`)?.career.player as { firstName?: string } | undefined; return p?.firstName ?? "-"; }).join();

if (OFF) {
  // As the app is today: nothing asks the internet, nothing can sign in, the old answers.
  put(1, made("Off"));
  await upload(1);
  const got = await fetch("/api/star/career?slot=1");
  check(!APP_SIGN_IN && !appBackupOn() && asked.length === 0, `sign-in off: nothing leaves the phone (${asked.join("; ")})`);
  check(got.status === 404, "sign-in off: the old answer to a save request");
  check((await B.startAppSignIn()) !== null && !(await B.finishAppSignIn(`${B.APP_RETURN}?code=ann`, () => {})), "sign-in off: no way in");
  check(!readAppAccount(), "sign-in off: no account");
} else {
  let session: { access_token: string; user: { id: string; email: string } } | null = null;
  let dead = false;
  B.setBackupParts({
    fetch: website as typeof fetch,
    auth: {
      getSession: async () => ({ data: { session: dead ? null : session }, error: null }),
      exchangeCodeForSession: async (code: string) => { session = { access_token: `login-${code}`, user: { id: `id-${code}`, email: `${code}@x.com` } }; return { data: { session, user: session.user }, error: null }; },
      signInWithOAuth: async () => ({ data: { provider: "google", url: "https://accounts.google.com/x" }, error: null }),
      signOut: async () => { session = null; return { error: null }; },
    } as never,
  });
  let reloads = 0;
  const signIn = (who: string) => B.finishAppSignIn(`${B.APP_RETURN}?code=${who}`, () => { reloads++; });

  // 1. No account: plays as ever, and asks nobody anything.
  put(1, made("Ann"));
  put(2, made("Bea"));
  await upload(1);
  check(asked.length === 0 && here() === "Ann,Bea,-", "no account: nothing leaves the phone");
  check((await (await fetch("/api/star/career/slots")).json()).mode === "device-only", "no account: the list says this phone only");

  // 2. Sign in: both careers go up, under this login, and stay on the phone.
  check(!(await B.finishAppSignIn("uk.co.other://signed-in?code=ann")), "somebody else's address is not ours");
  check(await signIn("ann") && reloads === 1, "back from Google: the game starts again");
  check(online("ann") === "Ann,Bea,-" && here() === "Ann,Bea,-", `every career goes up and stays (${online("ann")})`);
  check(asked.every((a) => a.includes("knowitball.co.uk/api/star/career") && a.endsWith("as ann")), "only the website's save route, with the player's own login");
  check(!S.hasUnsyncedProgress(S.slotScope(A, 1), S.peekSlotCareer(A, 1)!), "the phone knows it is safe");
  await signIn("ann");
  check(reloads === 1, "the same way back twice does it once");

  // 3. No signal: opens at once from the phone, plays, says nothing, then goes up.
  net.up = false;
  const t0 = Date.now(), off = await S.reconcileCareerLoad(A, 1);
  check(off.kind === "career" && off.career?.player.firstName === "Ann" && Date.now() - t0 < 300, "no signal: the phone's copy opens straight away");
  put(1, { ...S.peekSlotCareer(A, 1)!, money: 777 } as CareerState);
  await upload(1);
  check(S.hasUnsyncedProgress(S.slotScope(A, 1), S.peekSlotCareer(A, 1)!) && S.getSaveFailure() === null, "no signal: kept on the phone, no warning across the game");
  check(S.pendingUploadRetry(S.slotScope(A, 1)), "no signal: it will try again by itself");
  net.up = true;
  await upload(1);
  check(rows.get("ann#1")?.career.money === 777, "signal back: the progress goes up");

  put(1, { ...S.peekSlotCareer(A, 1)!, money: 778 } as CareerState);
  await S.saveCareerToCloud(S.peekSlotCareer(A, 1)!, 1, { scope: S.slotScope(A, 1), leavingPage: true });
  check(rows.get("ann#1")?.career.money === 778 && lastKeep, "putting the app away: the last save still goes, and is asked to outlive the page");

  // 4. A slow website never holds the start up.
  const real = website; let slow = true;
  B.setBackupParts({ auth: { getSession: async () => ({ data: { session }, error: null }) } as never, fetch: ((u: unknown, i: RequestInit) => slow ? new Promise(() => {}) : real(u, i)) as typeof fetch });
  const t1 = Date.now(), late = await S.reconcileCareerLoad(A, 1), took = Date.now() - t1;
  check(late.kind === "career" && late.career?.player.firstName === "Ann" && took < B.ASK_MS + 1500, `a stuck website: the phone's copy after ${Math.round(took / 100) / 10}s`);
  slow = false;

  // 5. A new phone: sign in and carry on.
  const auth = { getSession: async () => ({ data: { session: dead ? null : session }, error: null }), signOut: async () => { session = null; return { error: null }; }, exchangeCodeForSession: async (code: string) => { session = { access_token: `login-${code.split("-")[0]}`, user: { id: `id-${code.split("-")[0]}`, email: "a@x.com" } }; return { data: { session, user: session.user }, error: null }; } };
  B.setBackupParts({ auth: auth as never, fetch: website as typeof fetch });
  phone = phones.two; session = null;
  put(1, made("Cat")); // this phone already has a different career in slot 1
  await signIn("ann-2");
  check(here() === "Cat,Bea,-", `a new phone: free slots fill from the account (${here()})`);
  check(online("ann") === "Ann,Bea,-", "a different career online is never replaced");
  const ask = await S.reconcileCareerLoad(A, 1);
  check(ask.kind === "clash", "slot 1 holds two careers: the game asks which to keep");
  check(S.listCareerBackups(A).some((b) => S.careerFromBackup(b)?.player.firstName === "Cat"), "and the phone's own was copied to its backups before anything moved");

  // 6. The login runs out: careers stay, uploads stop, it asks to sign in again.
  phone = phones.one; dead = true;
  const before = asked.length;
  await upload(2);
  check(asked.length === before && readAppAccount()?.expired === true && !appBackupOn() && here() === "Ann,Bea,-", "a login that ran out: nothing lost, sign in again");
  dead = false;

  // 7. Sign out, and somebody else signs in on this phone: his account gets the phone's careers too, not a false "already there".
  await signIn("ann-3");
  await B.leaveAccount();
  check(readAppAccount() === null && here() === "Ann,Bea,-", "sign out: every career stays on the phone");
  await signIn("dan");
  check(online("dan") === "Ann,Bea,-", `another account starts with this phone's careers (${online("dan")})`);
  check(online("ann") === "Ann,Bea,-", "and the first account keeps its own");

  // 8. As the app is built today, without the switch.
  const r = spawnSync("npx", ["tsx", "tests/star/appBackup.mts"], { env: { ...process.env, KIB_TEST_OFF: "1" }, encoding: "utf8", timeout: 120_000 });
  check(r.status === 0, `the app without the switch: ${r.stdout}${r.stderr}`.slice(0, 900));
}

if (problems.length) { console.error("FAIL"); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log(OFF ? "PASS — sign-in off: the app is as it was" : "PASS — the phone app plays with no account and no signal; signed in, the same careers are in both places");
process.exit(0);

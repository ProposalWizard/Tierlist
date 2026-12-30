/**
 * Backups kept with the account (cards D4, D8).
 *   1. no table yet: asked once, nothing sent, everything else as before
 *   2. table there: every kept copy also goes up; another device lists and restores it
 *   3. the same copy on both is one row
 *   4. a deleted slot's own last career shows even without the table
 *   5. deleting on a full phone: the account keeps it, or the player is asked first
 *   6. signed out: nothing is ever sent
 * The fake server runs the REAL lib/star/accountHistory.ts on a fake database.
 */
import { gunzipSync } from "node:zlib";
import type { CareerState } from "../../lib/star/types";
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); else console.log("  ✓ " + what); };

const devices = { phone: new Map<string, string>(), pc: new Map<string, string>() };
let store = devices.phone; let full = false;
(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { if (full && k.startsWith("star-career-backups")) { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; } store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
const H = await import("../../lib/star/accountHistory");
const S = await import("../../lib/star/storage");
const A = await import("../../lib/star/accountBackups");
const { allBackupRows } = await import("../../lib/star/saveBackups");
const { keepCopyThen } = await import("../../lib/star/keepCopyThen");
const { setConfirmListener } = await import("../../lib/star/askConfirm");
const { makeInitialCareer } = await import("../../lib/star/careerFlow");
const { PREMIER_LEAGUE_CLUBS } = await import("../../lib/star/clubs");

// ── the fake database: rows, and PostgREST's `name:a->b->>c` picks ──
let table = false;
type Row = Record<string, unknown>;
const db: { star_career_history: Row[]; star_careers: Row[] } = { star_career_history: [], star_careers: [] };
const pick = (row: Row, cols: string) => Object.fromEntries(cols.split(",").map((c) => c.trim()).map((c) => {
  const [name, path] = c.includes(":") ? c.split(":") : [c, c];
  const text = path.includes("->>");
  let v: unknown = row;
  for (const k of path.split(/->>?/)) v = v == null ? null : (v as Row)[k];
  return [name, text && v != null ? String(v) : v ?? null];
}));
const fakeDb = {
  from: (t: string) => ({
    select: (cols: string) => {
      const go = (rows: Row[]): unknown => ({
        eq: (c: string, v: unknown) => go(rows.filter((r) => r[c] === v)),
        maybeSingle: async () => ({ data: rows[0] ? pick(rows[0], cols) : null, error: null }),
        then: (f: (x: unknown) => unknown) => Promise.resolve(t === "star_career_history" && !table ? { data: null, error: { message: "no table" } } : { data: rows.map((r) => pick(r, cols)), error: null }).then(f),
      });
      return go(db[t as "star_careers"]);
    },
    insert: (row: Row) => ({ select: async () => {
      if (!table) return { data: null, error: { message: "no table" } };
      const print = (c: unknown) => { const { sync: _s, ...r } = c as Row; void _s; return JSON.stringify(r); };
      if (db.star_career_history.some((r) => r.slot === row.slot && print(r.career) === print(row.career))) return { data: [], error: null };
      db.star_career_history.push({ id: db.star_career_history.length + 1, kept_at: new Date().toISOString(), ...row });
      return { data: [{ id: 1 }], error: null };
    } }),
  }),
};
let asks = 0, sends = 0;
(globalThis as { fetch?: unknown }).fetch = async (url: string, o?: { method?: string; body?: unknown }) => {
  const answer = (d: unknown, status = 200) => ({ ok: status < 400, status, json: async () => JSON.parse(JSON.stringify(d)) });
  if (!url.startsWith("/api/star/career/history")) return answer(o?.method ? { ok: true } : null);
  if (o?.method === "POST") {
    sends++;
    const b = JSON.parse(typeof o.body === "string" ? o.body : gunzipSync(Buffer.from(o.body as ArrayBuffer)).toString());
    return answer({ ok: await H.keepAccountBackup(fakeDb as never, fakeDb as never, "u", b.slot, b.why, b.career) });
  }
  const id = new URL(url, "http://x").searchParams.get("id");
  if (id) { const career = await H.readAccountBackup(fakeDb as never, "u", id); return answer({ career }, career ? 200 : 404); }
  asks++;
  return answer(await H.listAccountBackups(fakeDb as never, "u"));
};
/** Let the upload finish. `until`: wait for that to be true (up to 10 s), not a fixed time: packing a career takes longer
 *  than 60 ms on a busy computer, which is what failed this test once on 28 Dec 2026. The checks still say what must hold. */
const settle = async (until: () => boolean = () => true) => {
  await new Promise((r) => setTimeout(r, 60));
  for (const end = Date.now() + 10_000; !until() && Date.now() < end;) await new Promise((r) => setTimeout(r, 20));
};
const kept = (n: number) => () => db.star_career_history.length >= n;
const mk = (name: string, season = 1): CareerState => ({ ...makeInitialCareer({ firstName: name, lastName: "B", age: 18, position: "ST", club: "Arsenal", nationality: "England", startYear: 2026, skinTone: "light", clubBadge: null } as never, [...PREMIER_LEAGUE_CLUBS]), season });
const rowsOn = async (cur: CareerState | null = null) => allBackupRows(S.listCareerBackups("u"), (await A.fetchAccountBackups()).backups, 1, (b) => S.careerFromBackup(b as never), cur);

// 1. no table
S.backupCareer("u", 1, mk("Al"), "deleted"); await settle(() => asks >= 1);
S.backupCareer("u", 1, mk("Al", 2), "deleted"); await settle();
check(sends === 0 && asks === 1 && S.listCareerBackups("u").length === 2, "no table yet: asked once, nothing sent, both copies on the device");

// 4. the tombstone
db.star_careers.push({ user_id: "u", slot: 1, updated_at: new Date().toISOString(), career: { tombstone: true, last: S.listCareerBackups("u")[1].career } });
store = devices.pc;
let rows = await rowsOn();
check(rows.length === 1 && rows[0].id === "t-1" && rows[0].season === 2 && rows[0].whereWords === "On your account", "deleted on the phone: the computer lists it, even with no table");
const r1 = await S.restoreAccountBackup("u", (await A.fetchAccountBackups()).backups[0], null);
check(r1.ok && r1.career.season === 2 && S.loadCareer("u")?.season === 2, "…and brings it back");
db.star_careers.length = 0;

// 2 + 3. the table is there
table = true; await A.fetchAccountBackups(); store = devices.phone;
S.backupCareer("u", 1, mk("Bo", 3), "kept the online copy"); await settle(kept(1));
check(sends === 1 && db.star_career_history.length === 1, "the table is there: a kept copy goes to the account too");
S.backupCareer("u", 1, mk("Bo", 3), "kept the online copy"); await settle(() => sends >= 2);
check(db.star_career_history.length === 1, "the same copy again is kept once");
rows = await rowsOn();
check(rows.filter((r) => r.playerName === "Bo B").length === 1 && rows[0].whereWords === "On this device and your account", "on both: one row, says so");
store = devices.pc;
const onPc = S.loadCareer("u");
rows = await rowsOn(onPc);
const up = rows.find((r) => r.where === "account");
check(up?.playerName === "Bo B" && up.club === "Arsenal" && /A different career/.test(up.change), "the computer lists the phone's copy with its headline");
const meta = (await A.fetchAccountBackups()).backups[0];
const r2 = await S.restoreAccountBackup("u", meta, onPc); await settle(kept(2));
check(r2.ok && S.loadCareer("u")?.player.firstName === "Bo" && r2.ok && !!r2.kept, "…restores it, and the save there before is kept first");
check(db.star_career_history.length === 2, "…and that one goes to the account as well");
const r3 = await S.restoreAccountBackup("u", { ...meta, id: "h-999" }, onPc);
check(!r3.ok && S.loadCareer("u")?.player.firstName === "Bo", "a copy that cannot be fetched changes nothing");
check(await H.readAccountBackup(fakeDb as never, "someone-else", "h-1") === null, "another player's copy is never given out");
check(await H.readAccountBackup(fakeDb as never, "u", "h-1;drop") === null, "a made-up id reads nothing");

// 5. deleting on a full phone
full = true; let deleted = 0; const asked: string[] = []; let say = false;
setConfirmListener((a) => { if (a) { asked.push(a.text); a.resolve(say); } });
keepCopyThen("u", 1, mk("Cy"), () => deleted++); await settle(() => deleted === 1 || asked.length > 0);
check(deleted === 1 && !asked.length && db.star_career_history.some((r) => (r.career as CareerState).player.firstName === "Cy"), "full phone: the account keeps the copy, then it is deleted");
keepCopyThen(S.ANON_SCOPE, 1, mk("Di"), () => deleted++); await settle();
check(deleted === 1 && asked.length === 1 && /gone for good/.test(asked[0]), "full phone, signed out: asked first, and No deletes nothing");
say = true; keepCopyThen(S.ANON_SCOPE, 1, mk("Di"), () => deleted++); await settle();
check(deleted === 2, "…Delete anyway deletes it");
full = false; const n = sends;
let now = 0; keepCopyThen(S.ANON_SCOPE, 1, mk("Di"), () => now++);
check(now === 1, "the ordinary case deletes at once, with a copy kept");

// 6. signed out
await settle(); check(sends === n, "signed out: nothing is sent");

if (problems.length) { console.error("FAIL"); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log("PASS — kept copies follow the account once the table is there, and nothing changes until then");

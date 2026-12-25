/** A whole profile in memory, for tests: real rules, real SQLite, a clock you can move. */
import { DatabaseSync } from "node:sqlite";
import { migrate, run, within, type ArgsOf, type ResultOf, type RuleName } from "../worker/core/areas";
import type { Db, Val } from "../worker/core/db";
import { HUB, type Actor, type Ctx, type Outside } from "../worker/core/kit";

export function memoryDb(): Db {
  const d = new DatabaseSync(":memory:"); let deep = 0;
  return {
    all: <T,>(sql: string, ...a: Val[]) => d.prepare(sql).all(...a) as T[], each: (sql, row, ...a) => { for (const r of d.prepare(sql).iterate(...a)) row(r as never); }, run: (sql, ...a) => { if (a.length) d.prepare(sql).run(...a); else d.exec(sql); },
    tx: (fn) => { const n = `s${deep++}`; d.exec(`SAVEPOINT ${n}`); try { const r = fn(); d.exec(`RELEASE ${n}`); return r; } catch (e) { d.exec(`ROLLBACK TO ${n}`); d.exec(`RELEASE ${n}`); throw e; } finally { deep--; } },
  };
}
const person = (id: string, name: string, role: Actor["role"], canApprove: boolean): Actor => ({ personId: id, name, via: "site", role, canApprove, label: null, only: null });
export const harry = person("u_harry", "Harry", "owner", true), mikey = person("u_mikey", "Mikey", "owner", true), helper = person("u_help", "Sam", "member", false), viewer = person("u_view", "Vee", "viewer", false);
/** Mikey's Claude: can do the work, can't say yes. */
export const claude: Actor = { ...mikey, via: "claude", label: "Mikey's Claude", canApprove: false };
export const trusted: Actor = { ...mikey, via: "claude", label: "Mikey's Claude", canApprove: true };
export const START = Date.parse("2026-12-28T10:00:00Z");

export function world() {
  const db = memoryDb(), clock = { now: START }, out: Outside = { now: () => clock.now, site: "https://hub.test", link: (f, o) => `https://hub.test/m/${f.key}${o?.download ? "?d=1" : ""}` };
  migrate(db);
  const w = {
    db, clock, out, events: [] as string[],
    as<N extends RuleName>(who: Actor, name: N, args: ArgsOf<N>): ResultOf<N> { const r = run(db, who, out, name, args); w.events.push(...r.events.map((e) => e.kind)); return r.result; },
    hub<N extends RuleName>(name: N, args: ArgsOf<N>) { return w.as(HUB, name, args); },
    in<R>(fn: (c: Ctx) => R): R { const r = within(db, HUB, out, fn); w.events.push(...r.events.map((e) => e.kind)); return r.result; },
    /** Uploads a finished file the way the site does. */
    upload(who: Actor, videoId: string, o: { type?: string; seconds?: number; width?: number; height?: number; bytes?: number; name?: string } = {}) {
      const f = w.as(who, "file.start", { name: o.name ?? "cut.mp4", type: o.type ?? "video/mp4", bytes: o.bytes ?? 5_000_000, what: { to: "version", videoId } });
      return w.hub("file.ready", { id: f.id, bytes: o.bytes ?? 5_000_000, seconds: o.seconds ?? 40, width: o.width ?? 1080, height: o.height ?? 1920 }).version!;
    },
    jobs: () => db.all<{ id: string; kind: string; key: string; runAt: number }>("SELECT id,kind,key,runAt FROM jobs ORDER BY runAt"),
  };
  w.hub("people.set", { space: { id: "sp1", handle: "knowitball", name: "Knowitball", colour: "#14432a", tz: "Europe/London" }, people: [harry, mikey, helper, viewer].map((p) => ({ id: p.personId, name: p.name, colour: "#1f7a4a", role: p.role, canApprove: p.canApprove })) });
  return w;
}
export type World = ReturnType<typeof world>;

/** Every action and query there is, in one list. The site, the connector, the browser button and the command line all use these. */
import type { z } from "zod";
import { accountRules } from "./accounts";
import { boardRules } from "./boards";
import type { Db } from "./db";
import { docRules, findRules } from "./docs";
import { fileRules } from "./files";
import { Ctx, guard, oops, readArgs, type Actor, type Area, type Def, type Outside } from "./kit";
import { noteRules } from "./notes";
import { postRules } from "./posts";
import { resultRules } from "./results";
import { MIGRATIONS } from "./schema";
import { askRules, partnerRules, settingRules } from "./settings";
import { swipeRules } from "./swipes";
import { firstLists, videoRules } from "./videos";
import { wordRules } from "./words";
import type { EventRow } from "../../shared/types";

export const RULES = { ...videoRules, ...fileRules, ...postRules, ...wordRules, ...docRules, ...findRules, ...boardRules, ...swipeRules, ...noteRules, ...accountRules, ...settingRules, ...partnerRules, ...askRules, ...resultRules };
export type Rules = typeof RULES;
export type RuleName = keyof Rules;
export type QueryName = { [K in RuleName]: Rules[K]["type"] extends "query" ? K : never }[RuleName];
export type ActionName = { [K in RuleName]: Rules[K]["type"] extends "action" ? K : never }[RuleName];
export type ArgsOf<N extends RuleName> = z.input<Rules[N]["args"]>;
export type ResultOf<N extends RuleName> = ReturnType<Rules[N]["run"]>;

export interface Ran<R = unknown> { result: R; type: "action" | "query"; changed: Area[]; events: EventRow[] }
/** Runs one action or query for someone. The only way anything in a profile is ever read or changed. */
export function run<N extends RuleName>(db: Db, who: Actor, out: Outside, name: N, raw: ArgsOf<N>): Ran<ResultOf<N>> {
  const d = Object.hasOwn(RULES, name) ? (RULES[name] as unknown as Def) : null; if (!d) throw oops("bad", `There is no action called "${String(name)}".`);
  guard(name, d, who); const args = readArgs(d.args, raw), c = new Ctx(db, who, out);
  const result = (d.type === "query" ? d.run(c, args) : db.tx(() => { const r = d.run(c, args); sendOn(c); return r; })) as ResultOf<N>;
  return { result, type: d.type, changed: [...c.changed], events: c.events };
}
/** Runs some of the hub's own work in one go, with the same all-or-nothing rule. */
export function within<R>(db: Db, who: Actor, out: Outside, fn: (c: Ctx) => R): Ran<R> {
  const c = new Ctx(db, who, out), result = db.tx(() => { const r = fn(c); sendOn(c); return r; }); return { result, type: "action", changed: [...c.changed], events: c.events };
}
/** Things people hear about on their phone. */
export const PHONE = new Set(["hand_due", "post_failed", "post_missed", "post_back", "account_lost", "hit", "nothing_today"]);
/** Passes what happened on to Slack, other services and phones, as jobs, so a slow service never holds anyone up. */
function sendOn(c: Ctx) {
  if (!c.events.length) return;
  const hooks = c.db.all<{ id: string; kinds: string }>("SELECT id,kinds FROM hooks WHERE isOn=1");
  for (const e of c.events) {
    for (const h of hooks) if ((JSON.parse(h.kinds) as string[]).includes(e.kind)) c.job("hook.send", `${h.id}:${e.id}`);
    if (PHONE.has(e.kind) || (e.kind === "post_draft" && (e.via !== "site" || !c.who.canApprove))) c.job("push.send", String(e.id));
  }
}

/** Brings the database up to date. Runs every time the profile wakes up. */
export function migrate(db: Db) {
  db.run("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) WITHOUT ROWID");
  const at = Number(db.all<{ value: string }>("SELECT value FROM meta WHERE key='schema'")[0]?.value ?? 0);
  for (let i = at; i < MIGRATIONS.length; i++) db.tx(() => {
    for (const s of MIGRATIONS[i]!.split(/;\s*\n/)) if (s.trim()) db.run(s);
    db.run("INSERT INTO meta (key,value) VALUES ('schema',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value", String(i + 1));
    if (i === 0) firstLists(new Ctx(db, { personId: "hub", name: "The hub", via: "system", role: "owner", canApprove: false, label: null, only: null }, { now: () => Date.now(), site: "", link: () => "" }));
  });
}
